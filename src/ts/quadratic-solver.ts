function formatNumber(value: number): string {
    const rounded = Number(value.toPrecision(3));
    if (Object.is(rounded, -0)) {
        return "0";
    }

    return rounded.toLocaleString("en-US", {
        maximumSignificantDigits: 3,
        useGrouping: false,
    });
}

export default function CreateQuadraticSolution(a: number, b: number, c: number): string[] {
    if (![a, b, c].every(Number.isFinite)) {
        throw new RangeError("Enter finite numeric values for a, b, and c.");
    }
    if (a === 0) {
        throw new RangeError("The coefficient a must not be zero.");
    }

    const discriminant = b ** 2 - 4 * a * c;
    const denominator = 2 * a;
    if (!Number.isFinite(discriminant) || denominator === 0) {
        throw new RangeError("These coefficients are too large or small to solve safely.");
    }

    const formattedA = formatNumber(a);
    const formattedB = formatNumber(b);
    const formattedC = formatNumber(c);
    const formattedDiscriminant = formatNumber(discriminant);
    const steps = [
        `${formattedA} x^2 + ${formattedB} x + ${formattedC} = 0`,
        `Delta = b^2 - 4 a c = (${formattedB})^2 - 4 * {${formattedA}} * {${formattedC}} = ${formattedDiscriminant}`,
    ];

    if (discriminant < 0) {
        const squareRoot = Math.sqrt(-discriminant);
        const real_part = -b / denominator;
        const imaginary_part = squareRoot / denominator;

        steps.push(
            "Delta < 0:",
            `x_1 = {-b + sqrt {Delta}} / 2a = {-${formattedB}} / {2 * ${formattedA}} + {i sqrt {${-formattedDiscriminant}}} / {2 * ${formattedA}} = ${formatNumber(real_part)} + ${formatNumber(imaginary_part)} i`,
            `x_2 = {-b - sqrt {Delta}} / 2a = {-${formattedB}} / {2 * ${formattedA}} - {i sqrt {${-formattedDiscriminant}}} / {2 * ${formattedA}} = ${formatNumber(real_part)} - ${formatNumber(imaginary_part)} i`,
        );
    } else if (discriminant === 0) {
        const root = -b / denominator;
        if (!Number.isFinite(root)) {
            throw new RangeError("These coefficients are too large or small to solve safely.");
        }

        steps.push(
            "Delta = 0:",
            `x = {-b} / {2a} = {-${formattedB}} / {2 * ${formattedA}} = ${formatNumber(root)}`,
        );
    } else {
        const squareRoot = Math.sqrt(discriminant);
        const root1 = (-b + squareRoot) / denominator;
        const root2 = (-b - squareRoot) / denominator;
        if (!Number.isFinite(root1) || !Number.isFinite(root2)) {
            throw new RangeError("These coefficients are too large or small to solve safely.");
        }

        steps.push(
            "Delta > 0:",
            `x_1 = {-b + sqrt {Delta}} / 2a = {-${formattedB} + sqrt {${formattedDiscriminant}}} / {2 * ${formattedA}} = ${formatNumber(root1)}`,
            `x_2 = {-b - sqrt {Delta}} / 2a = {-${formattedB} - sqrt {${formattedDiscriminant}}} / {2 * ${formattedA}} = ${formatNumber(root2)}`,
        );
    }

    return steps;
}
