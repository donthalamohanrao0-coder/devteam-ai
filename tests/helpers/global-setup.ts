import { recreateDatabase, testDatabaseUrl } from "./test-db";

export default function setup(): void {
  recreateDatabase(testDatabaseUrl());
}
