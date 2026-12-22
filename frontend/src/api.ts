import type { ValidationProblem } from "./types";

export function getFilterQuery(month: string, year: string, category = "") {
  const params = new URLSearchParams();

  if (month) params.set("month", month);
  if (year) params.set("year", year);
  if (category) params.set("category", category);

  const text = params.toString();
  return text ? `?${text}` : "";
}

export function sendJson(url: string, method: string, body: unknown) {
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function readErrors(response: Response) {
  const problem: ValidationProblem = await response.json();
  return Object.values(problem.errors).flat();
}
