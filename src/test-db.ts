import { AppDataSource } from "./config/data-source.js";

async function testDatebase() {
    try {
        await AppDataSource.initialize();

        console.log("PostgreSQL connected successfully!");
        console.log("Database:", AppDataSource.options.database);

        await AppDataSource.destroy();
    } catch (error) {
        console.error("Database connection failed:", error);
        process.exitCode = 1;
    }
}

testDatebase();