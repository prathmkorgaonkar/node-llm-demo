
interface CalculatorInput {
  a: number;
  b: number;
  operation: "add" | "subtract" | "multiply" | "divide";
}


export function calculate(input: unknown): string {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return "Error: Invalid calculator input.";
  }

  const args = input as Record<string, unknown>;
  const { a, b, operation } = args;

  if (typeof a !== "number" || typeof b !== "number" || !Number.isFinite(a) || !Number.isFinite(b)) {
    return "Error: a and b must be finite numbers.";
  }

  if (operation !== "add" && operation !== "subtract" && operation !== "multiply" && operation !== "divide") {
    return "Error: Invalid operation.";
  }

  if (Number.isInteger(a) && Number.isInteger(b) && operation !== "divide" && (!Number.isSafeInteger(a) || !Number.isSafeInteger(b))) {
    return "Error: Unsafe integer input. Exact calculation is not guaranteed.";
  }

  let result: number;

  switch (operation) {
    case "add":
      result = a + b;
      break;

    case "subtract":
      result = a - b;
      break;

    case "multiply":
      result = a * b;
      break;

    case "divide":
      if (b === 0) {
        return "Error: Division by zero is not allowed.";
      }
      result = a / b;
      break;
  }

  if (!Number.isFinite(result)) {
    return "Error: Result is not a finite number.";
  }

  if (Number.isInteger(result) && !Number.isSafeInteger(result)) {
    return "Error: Result exceeds JavaScript's safe integer range. Exact precision cannot be guaranteed.";
  }

  return String(result);
}
