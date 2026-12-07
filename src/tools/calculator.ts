
interface CalculatorInput {
  a: number;
  b: number;
  operation: "add" | "subtract" | "multiply" | "divide";
}

export function calculate(input: unknown): string {
  if (typeof input !== "object" || input === null) {
    return "Error: Invalid calculator input.";
  }

  const args = input as Record<string, unknown>;

  const { a, b, operation } = args;

  if (
    typeof a !== "number" ||
    typeof b !== "number" ||
    !Number.isFinite(a) ||
    !Number.isFinite(b)
  ) {
    return "Error: a and b must be finite numbers.";
  }

  if (
    operation !== "add" &&
    operation !== "subtract" &&
    operation !== "multiply" &&
    operation !== "divide"
  ) {
    return "Error: Invalid operation.";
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

  return String(result);
}
