export type FocusSessionRow = {
  id: number
  topic: string | null
  start_date_time: string
  end_date_time: string
  total_duration: number
  habit_id: number | null
  task_id: string | null
  tags: string | null
  created_at: string
  updated_at: string
}

export type FocusSessionWriteRow = Omit<
  FocusSessionRow,
  'id' | 'created_at' | 'updated_at'
>
