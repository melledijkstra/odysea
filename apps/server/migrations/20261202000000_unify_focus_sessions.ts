import type { Knex } from 'knex'

const FOCUS_SESSIONS_TABLE = 'focus-sessions'

export async function up(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists(FOCUS_SESSIONS_TABLE)
  await knex.schema.createTable(FOCUS_SESSIONS_TABLE, (table) => {
    table.increments('id').primary()
    table.string('topic').nullable()
    table.string('startDateTime').notNullable()
    table.string('endDateTime').notNullable()
    table.integer('totalDuration').notNullable()
    table.integer('habitId').nullable()
    table.string('taskId').nullable()
    table.text('tags').nullable()
    table.string('createdAt').notNullable()
    table.string('updatedAt').notNullable()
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
