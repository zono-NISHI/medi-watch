-- ============================================================
--  0009_お薬の時刻ごとにアラームを ON / OFF できるようにする
--  実行場所: Supabase ダッシュボード > SQL Editor
--  （0001 → 0002 → 0003 → 0004 → 0005 → 0006 → 0007 → 0008 の後に実行してください）
-- ============================================================
--
--  背景:
--    これまで、服薬時刻を登録すると、その時刻には必ずアラーム（アプリの中の全画面・
--    Android アプリの端末のアラーム・「お薬の時間です」の通知）が鳴っていた。
--    「この時刻は家にいる人が声をかけるので鳴らさなくてよい」「夜中の時刻は音を出したくない」
--    といった場合に、お薬や時刻を消さずに、アラームだけを止められるようにする。
--
--  このマイグレーションで行うこと:
--    1. medication_schedules に alarm_enabled（アラームを鳴らすか）を追加する。既定は TRUE（鳴らす）。
--       OFF にしても、服薬の記録（medication_logs）はこれまでどおり作られ、ホーム画面にも出る。
--       記録が無いまま30分たったときの家族へのお知らせも、これまでどおり送られる。
--    2. updated_at を自動で書き換えるトリガーを、アラームの ON / OFF だけを変えたときは
--       updated_at を動かさないものに差し替える。
--       updated_at は「服薬時刻を過ぎてから登録・変更した予定は、今日は記録を作らない・鳴らさない」の
--       判定に使っている（src/services/reminderCron.js・public/js/alarm.js）。アラームを切り替えただけで
--       「予定を変えた」と見なされないようにするため。
--
--  サーバーを更新する前に実行してください（実行しないままだと、サーバーが alarm_enabled の列を
--  読めず、「お薬の時間です」の通知が送られなくなります）。
--  何度実行しても同じ結果になるように書いてある。
-- ============================================================

ALTER TABLE public.medication_schedules
  ADD COLUMN IF NOT EXISTS alarm_enabled BOOLEAN NOT NULL DEFAULT TRUE;

COMMENT ON COLUMN public.medication_schedules.alarm_enabled
  IS 'この時刻にアラーム（アプリの全画面・端末のアラーム・「お薬の時間です」の通知）で知らせるか';

-- アラームの ON / OFF だけを変えたときは updated_at を動かさない
CREATE OR REPLACE FUNCTION public.set_schedule_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (to_jsonb(NEW) - 'alarm_enabled' - 'updated_at') = (to_jsonb(OLD) - 'alarm_enabled' - 'updated_at') THEN
    NEW.updated_at = OLD.updated_at;
  ELSE
    NEW.updated_at = NOW();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_schedules_updated_at ON public.medication_schedules;
CREATE TRIGGER set_schedules_updated_at
  BEFORE UPDATE ON public.medication_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_schedule_updated_at();
