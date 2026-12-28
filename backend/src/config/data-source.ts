
import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";

import { Conversation } from "../entities/conversation.entity.js";
import { Message } from "../entities/message.entity.js";
import { Memory } from "../entities/memory.entity.js";
import { User } from "../entities/user.entity.js";

export const AppDataSource = new DataSource({
    type: "postgres",

    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? "postgres",
    password: process.env.DB_PASSWORD ?? "password",
    database: process.env.DB_DATABASE ?? "node_llm_demo",

    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,

    entities: [Conversation, Message, Memory, User],

    migrations: [process.env.NODE_ENV === "production" ? "dist/migrations/*.js" : "src/migrations/*.ts"],

    migrationsTableName: "typeorm_migrations",

    // Temporary: keep enabled until the migration baseline is prepared.
    synchronize: false,

    logging: false,
});
