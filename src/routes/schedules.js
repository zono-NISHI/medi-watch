// ============================================================
//  服薬スケジュール（medication_schedules）関連 API
// ============================================================
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, sendSupabaseError } = require('../lib/utils');
const { syncTodayLog } = require('../lib/scheduleLogs');
const { duplicateTimeError, hasActiveScheduleAt, toHHMM } = require('../lib/scheduleTimes');

const router = express.Router();
router.use(requireAuth);

// ----------------------------------------------------------
// GET /api/schedules?patient_id=xxx
// 当日の服薬スケジュール一覧（曜日でフィルタ）
// ----------------------------------------------------------
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const patientId = req.query.patient_id || req.user.id;

    const { data, error } = await req.supabase
      .from('medication_schedules')
      .select('*, medications(name, dosage, unit, notes)')
      .eq('patient_id', patientId)
      .eq('is_active', true)
      .order('scheduled_time', { ascending: true });

    if (error) return sendSupabaseError(res, error, 'スケジュールの取得に失敗しました。');
    res.json({ schedules: data });
  })
);

// ----------------------------------------------------------
// POST /api/schedules
// body: { medication_id, scheduled_time, days_of_week, meal_timing, reminder_minutes }
// ----------------------------------------------------------
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { medication_id, scheduled_time, days_of_week, meal_timing, reminder_minutes } = req.body;
    if (!medication_id || !scheduled_time) {
      return res.status(400).json({ error: '薬とスケジュール時刻は必須です。' });
    }

    // 同じお薬に同じ時刻のスケジュールがすでにあれば登録しない
    const { found, error: dupErr } = await hasActiveScheduleAt(req.supabase, medication_id, scheduled_time);
    if (dupErr) return sendSupabaseError(res, dupErr, 'スケジュールの確認に失敗しました。');
    if (found) return res.status(409).json(duplicateTimeError(toHHMM(scheduled_time)));

    const { data, error } = await req.supabase
      .from('medication_schedules')
      .insert({
        medication_id,
        patient_id: req.user.id,
        scheduled_time,
        days_of_week: days_of_week || [0, 1, 2, 3, 4, 5, 6],
        meal_timing: meal_timing || 'after',
        reminder_minutes: reminder_minutes ?? 5,
      })
      .select()
      .single();

    if (error) return sendSupabaseError(res, error, 'スケジュールの登録に失敗しました。');
    await syncTodayLog(req.supabase, data);
    res.status(201).json({ schedule: data });
  })
);

// ----------------------------------------------------------
// PATCH /api/schedules/:id
// alarm_enabled: この時刻にアラームで知らせるか（お薬の管理画面の「アラーム」ボタンで切り替える）
// ----------------------------------------------------------
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const allowed = ['scheduled_time', 'days_of_week', 'meal_timing', 'reminder_minutes', 'is_active', 'alarm_enabled'];
    if ('alarm_enabled' in req.body && typeof req.body.alarm_enabled !== 'boolean') {
      return res.status(400).json({ error: 'アラームの設定が正しくありません。' });
    }
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    // 時刻を変える・停止中のものを再開するときは、同じお薬の同じ時刻と重ならないか確かめる
    if (updates.scheduled_time !== undefined || updates.is_active === true) {
      const { data: target, error: getErr } = await req.supabase
        .from('medication_schedules')
        .select('id, medication_id, scheduled_time, is_active')
        .eq('id', req.params.id)
        .single();
      if (getErr) return sendSupabaseError(res, getErr, 'スケジュールが見つかりません。');

      const willBeActive = updates.is_active ?? target.is_active;
      const time = updates.scheduled_time ?? target.scheduled_time;
      if (willBeActive) {
        const { found, error: dupErr } = await hasActiveScheduleAt(req.supabase, target.medication_id, time, target.id);
        if (dupErr) return sendSupabaseError(res, dupErr, 'スケジュールの確認に失敗しました。');
        if (found) return res.status(409).json(duplicateTimeError(toHHMM(time)));
      }
    }

    const { data, error } = await req.supabase
      .from('medication_schedules')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return sendSupabaseError(res, error, 'スケジュールの更新に失敗しました。');
    if (['scheduled_time', 'days_of_week', 'is_active'].some((key) => key in updates)) {
      await syncTodayLog(req.supabase, data);
    }
    res.json({ schedule: data });
  })
);

// ----------------------------------------------------------
// DELETE /api/schedules/:id
// お薬の管理画面で、服薬時刻（アラーム）を1つだけ削除する
// 行は消さずに停止（is_active = false）にする。行を消すと服薬記録まで消えてしまうため
// （medication_logs.schedule_id は ON DELETE CASCADE）。お薬の削除・編集画面で時刻を外したときと同じ扱い。
// これからの「未記録」だけを消し、服薬済み・スキップ・飲み忘れ（予定時刻を過ぎた未記録）は履歴として残す。
// ----------------------------------------------------------
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { data: stopped, error } = await req.supabase
      .from('medication_schedules')
      .update({ is_active: false })
      .eq('id', req.params.id)
      .eq('is_active', true)
      .select('id')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error, 'スケジュールの削除に失敗しました。');
    // 見つからない（すでに削除済み・ほかの人の時刻）ときは、RLS で0件になる
    if (!stopped) return res.status(404).json({ error: 'この時刻は見つかりませんでした。画面を読み込み直してください。' });

    const { error: logErr } = await req.supabase
      .from('medication_logs')
      .delete()
      .eq('schedule_id', stopped.id)
      .eq('status', 'pending')
      .gt('scheduled_at', new Date().toISOString());
    if (logErr) return sendSupabaseError(res, logErr, '未記録の予定の削除に失敗しました。');

    res.json({ message: '削除しました。' });
  })
);

module.exports = router;
