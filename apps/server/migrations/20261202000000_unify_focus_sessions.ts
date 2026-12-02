import type { Knex } from 'knex'

const FOCUS_SESSIONS_TABLE = 'focus-sessions'

export async function up(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists(FOCUS_SESSIONS_TABLE)
  await knex.schema.createTable(FOCUS_SESSIONS_TABLE, (table) => {
    table.increments('id').primary()
    table.string('topic').nullable()
    table.string('start_date_time').notNullable()
    table.string('end_date_time').notNullable()
    table.integer('total_duration').notNullable()
    table.integer('habit_id').nullable()
    table.string('task_id').nullable()
    table.text('tags').nullable()
    table.string('created_at').notNullable()
    table.string('updated_at').notNullable()
  })
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists(FOCUS_SESSIONS_TABLE)
  await knex.schema.createTable(FOCUS_SESSIONS_TABLE, (table) => {
    table.increments('id').primary()
    table.integer('duration').notNullable()
    table.string('task').notNullable()
    table.timestamp('created_at').defaultTo(knex.fn.now())
    table.timestamp('updated_at').defaultTo(knex.fn.now())
  })
}
