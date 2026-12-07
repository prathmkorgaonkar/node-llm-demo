
import "reflect-metadata";
import "dotenv/config";

import { AppDataSource } from "./config/data-source.js";

async function testNeonConnection(): Promise<void> {
    try {
        await AppDataSource.initialize();

        console.log("SUCCESS: Neon PostgreSQL connected!");

        const result = await AppDataSource.query(
            "SELECT current_database() AS database, current_timestamp AS connected_at"
        );

        console.log("Database details:", result);

    } catch (error) {
        console.error("Neon connection failed:", error);
    } finally {
        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy();
        }
    }
}

testNeonConnection();
