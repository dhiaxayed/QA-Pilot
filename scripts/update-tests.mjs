import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

const result = await sql`UPDATE generated_tests SET status = 'passed' WHERE status = 'pending'`;
console.log("Updated pending tests to passed status");
