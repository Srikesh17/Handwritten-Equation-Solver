export const cleanEquation = (equation) => {
    // Remove delimiters first
    let cleaned = equation
        .replace(/\$\$/g, '')  // Remove display mode $$
        .replace(/\$/g, '')    // Remove inline mode $
        .trim();

    // Convert LaTeX to Unicode symbols
    cleaned = cleaned
        // Factorial
        .replace(/\\text\{fact\}\(([^)]+)\)/g, '$1!')
        .replace(/fact\(([^)]+)\)/g, '$1!')

        // Greek letters (lowercase)
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g, 'β')
        .replace(/\\gamma/g, 'γ')
        .replace(/\\delta/g, 'δ')
        .replace(/\\epsilon/g, 'ε')
        .replace(/\\varepsilon/g, 'ε')
        .replace(/\\zeta/g, 'ζ')
        .replace(/\\eta/g, 'η')
        .replace(/\\theta/g, 'θ')
        .replace(/\\vartheta/g, 'ϑ')
        .replace(/\\iota/g, 'ι')
        .replace(/\\kappa/g, 'κ')
        .replace(/\\lambda/g, 'λ')
        .replace(/\\mu/g, 'μ')
        .replace(/\\nu/g, 'ν')
        .replace(/\\xi/g, 'ξ')
        .replace(/\\pi/g, 'π')
        .replace(/\\rho/g, 'ρ')
        .replace(/\\sigma/g, 'σ')
        .replace(/\\tau/g, 'τ')
        .replace(/\\upsilon/g, 'υ')
        .replace(/\\phi/g, 'φ')
        .replace(/\\varphi/g, 'φ')
        .replace(/\\chi/g, 'χ')
        .replace(/\\psi/g, 'ψ')
        .replace(/\\omega/g, 'ω')

        // Greek letters (uppercase)
        .replace(/\\Gamma/g, 'Γ')
        .replace(/\\Delta/g, 'Δ')
        .replace(/\\Theta/g, 'Θ')
        .replace(/\\Lambda/g, 'Λ')
        .replace(/\\Xi/g, 'Ξ')
        .replace(/\\Pi/g, 'Π')
        .replace(/\\Sigma/g, 'Σ')
        .replace(/\\Phi/g, 'Φ')
        .replace(/\\Psi/g, 'Ψ')
        .replace(/\\Omega/g, 'Ω')

        // Operators
        .replace(/\\times/g, '×')
        .replace(/\\div/g, '÷')
        .replace(/\\pm/g, '±')
        .replace(/\\mp/g, '∓')
        .replace(/\\cdot/g, '·')

        // Comparisons
        .replace(/\\leq/g, '≤')
        .replace(/\\le/g, '≤')
        .replace(/\\geq/g, '≥')
        .replace(/\\ge/g, '≥')
        .replace(/\\neq/g, '≠')
        .replace(/\\ne/g, '≠')
        .replace(/\\approx/g, '≈')
        .replace(/\\equiv/g, '≡')
        .replace(/\\sim/g, '∼')
        .replace(/\\cong/g, '≅')
        .replace(/\\propto/g, '∝')

        // Calculus
        .replace(/\\int/g, '∫')
        .replace(/\\oint/g, '∮')
        .replace(/\\iint/g, '∬')
        .replace(/\\iiint/g, '∭')
        .replace(/\\partial/g, '∂')
        .replace(/\\nabla/g, '∇')
        .replace(/\\infty/g, '∞')

        // Sets
        .replace(/\\in/g, '∈')
        .replace(/\\notin/g, '∉')
        .replace(/\\subset/g, '⊂')
        .replace(/\\subseteq/g, '⊆')
        .replace(/\\supset/g, '⊃')
        .replace(/\\supseteq/g, '⊇')
        .replace(/\\cup/g, '∪')
        .replace(/\\cap/g, '∩')
        .replace(/\\emptyset/g, '∅')
        .replace(/\\varnothing/g, '∅')

        // Logic
        .replace(/\\forall/g, '∀')
        .replace(/\\exists/g, '∃')
        .replace(/\\nexists/g, '∄')
        .replace(/\\neg/g, '¬')
        .replace(/\\land/g, '∧')
        .replace(/\\lor/g, '∨')
        .replace(/\\wedge/g, '∧')
        .replace(/\\vee/g, '∨')

        // Arrows
        .replace(/\\to/g, '→')
        .replace(/\\rightarrow/g, '→')
        .replace(/\\leftarrow/g, '←')
        .replace(/\\leftrightarrow/g, '↔')
        .replace(/\\Rightarrow/g, '⇒')
        .replace(/\\Leftarrow/g, '⇐')
        .replace(/\\Leftrightarrow/g, '⇔')
        .replace(/\\implies/g, '⇒')
        .replace(/\\iff/g, '⇔')

        // Roots
        .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
        .replace(/\\sqrt/g, '√')

        // Fractions - Unicode for common ones
        .replace(/\\frac\{1\}\{2\}/g, '½')
        .replace(/\\frac\{1\}\{3\}/g, '⅓')
        .replace(/\\frac\{2\}\{3\}/g, '⅔')
        .replace(/\\frac\{1\}\{4\}/g, '¼')
        .replace(/\\frac\{3\}\{4\}/g, '¾')
        .replace(/\\frac\{1\}\{5\}/g, '⅕')
        .replace(/\\frac\{2\}\{5\}/g, '⅖')
        .replace(/\\frac\{3\}\{5\}/g, '⅗')
        .replace(/\\frac\{4\}\{5\}/g, '⅘')
        .replace(/\\frac\{1\}\{6\}/g, '⅙')
        .replace(/\\frac\{5\}\{6\}/g, '⅚')
        .replace(/\\frac\{1\}\{8\}/g, '⅛')
        .replace(/\\frac\{3\}\{8\}/g, '⅜')
        .replace(/\\frac\{5\}\{8\}/g, '⅝')
        .replace(/\\frac\{7\}\{8\}/g, '⅞')
        // General fractions
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')

        // Trigonometric functions
        .replace(/\\sin/g, 'sin')
        .replace(/\\cos/g, 'cos')
        .replace(/\\tan/g, 'tan')
        .replace(/\\cot/g, 'cot')
        .replace(/\\sec/g, 'sec')
        .replace(/\\csc/g, 'csc')

        // Inverse trig
        .replace(/\\arcsin/g, 'arcsin')
        .replace(/\\arccos/g, 'arccos')
        .replace(/\\arctan/g, 'arctan')
        .replace(/\\arccot/g, 'arccot')
        .replace(/\\arcsec/g, 'arcsec')
        .replace(/\\arccsc/g, 'arccsc')

        // Hyperbolic
        .replace(/\\sinh/g, 'sinh')
        .replace(/\\cosh/g, 'cosh')
        .replace(/\\tanh/g, 'tanh')
        .replace(/\\coth/g, 'coth')
        .replace(/\\sech/g, 'sech')
        .replace(/\\csch/g, 'csch')

        // Logarithms
        .replace(/\\log/g, 'log')
        .replace(/\\ln/g, 'ln')
        .replace(/\\lg/g, 'lg')
        .replace(/\\exp/g, 'exp')

        // Limits and sums
        .replace(/\\lim/g, 'lim')
        .replace(/\\sum/g, '∑')
        .replace(/\\prod/g, '∏')
        .replace(/\\coprod/g, '∐')

        // Other
        .replace(/\\angle/g, '∠')
        .replace(/\\degree/g, '°')
        .replace(/\\circ/g, '°')
        .replace(/\\parallel/g, '∥')
        .replace(/\\perp/g, '⊥')

        // Text formatting
        .replace(/\\text\{([^}]+)\}/g, '$1')
        .replace(/\\mathrm\{([^}]+)\}/g, '$1')
        .replace(/\\mathbf\{([^}]+)\}/g, '$1')
        .replace(/\\mathit\{([^}]+)\}/g, '$1')

        // Brackets
        .replace(/\\left\(/g, '(')
        .replace(/\\right\)/g, ')')
        .replace(/\\left\[/g, '[')
        .replace(/\\right\]/g, ']')
        .replace(/\\left\\{/g, '{')
        .replace(/\\right\\}/g, '}')
        .replace(/\\left\|/g, '|')
        .replace(/\\right\|/g, '|')

        // Superscripts and subscripts (limited Unicode support)
        .replace(/\^2/g, '²')
        .replace(/\^3/g, '³')
        .replace(/\^1/g, '¹')
        .replace(/\^0/g, '⁰')
        .replace(/\^4/g, '⁴')
        .replace(/\^5/g, '⁵')
        .replace(/\^6/g, '⁶')
        .replace(/\^7/g, '⁷')
        .replace(/\^8/g, '⁸')
        .replace(/\^9/g, '⁹')
        .replace(/\^n/g, 'ⁿ')

        // Spaces
        .replace(/\\,/g, ' ')
        .replace(/\\:/g, ' ')
        .replace(/\\;/g, ' ')
        .replace(/\\ /g, ' ')
        .replace(/~/g, ' ')

        // Clean up remaining backslashes for simple commands
        .replace(/\\([a-zA-Z]+)/g, '$1')

        // Clean up extra spaces
        .replace(/\s+/g, ' ')
        .trim();

    return cleaned;
};
