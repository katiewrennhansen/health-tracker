// Runs before every test file.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Adds DOM matchers such as toBeInTheDocument() to expect(), and unmounts each test's rendered
// components afterwards so tests don't affect each other.
afterEach(() => {
  cleanup();
});
