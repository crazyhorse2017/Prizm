import {
  dedentAndNormalizeWhitespace,
  detectCodeLanguage,
  formatCodeSnippet,
  tokenizeCodeForHighlight,
} from '../../src/utils/codeFormatter.ts';

export function register(test: any, assert: any) {
  test('detectCodeLanguage accurately identifies JSON, HTML, SQL, Python, TS, JS, CSS, SCSS, C-brace, and plain text', () => {
    assert.equal(detectCodeLanguage('{"primary":"#8B75C9","dark":true}'), 'json');
    assert.equal(detectCodeLanguage('<div class="card"><span>Hello</span></div>'), 'html');
    assert.equal(detectCodeLanguage('SELECT id, username FROM users WHERE plan_tier = \'pro\';'), 'sql');
    assert.equal(detectCodeLanguage('def compute_palette(hex_val):\n    return [hex_val]'), 'python');
    assert.equal(detectCodeLanguage('interface ThemeTokens {\n  accent: string;\n}'), 'typescript');
    assert.equal(detectCodeLanguage('const palette = ["#8B75C9", "#00F5D4"];\nexport default palette;'), 'javascript');
    assert.equal(detectCodeLanguage(':root { --accent: #8B75C9; --surface: #121722; }'), 'css');
    assert.equal(detectCodeLanguage('$accent: #8B75C9;\n.btn { color: $accent; }'), 'scss');
    assert.equal(detectCodeLanguage('void main() { vec4 col = vec4(1.0); }'), 'c-brace');
    assert.equal(detectCodeLanguage('PORT=8080\nNODE_ENV=production'), 'plain');
  });

  test('formatCodeSnippet auto-formats JSON, CSS, HTML, SQL, Python, and JS/TS', () => {
    // 1. JSON
    const jsonRes = formatCodeSnippet('{"name":"Prizm","colors":["#8B75C9","#65BFA5"]}', 'json');
    assert.equal(
      jsonRes.formatted,
      '{\n  "name": "Prizm",\n  "colors": [\n    "#8B75C9",\n    "#65BFA5"\n  ]\n}'
    );

    // 2. CSS
    const cssRes = formatCodeSnippet(':root{--accent:#8B75C9;--bg:rgb(11, 15, 25);}', 'css');
    assert.equal(
      cssRes.formatted,
      ':root {\n  --accent: #8B75C9;\n  --bg: rgb(11, 15, 25);\n}'
    );

    // 3. HTML
    const htmlRes = formatCodeSnippet('<div class="card"><img src="a.png"/><h1>Prizm</h1></div>', 'html');
    assert.equal(
      htmlRes.formatted,
      '<div class="card">\n  <img src="a.png"/>\n  <h1>Prizm</h1>\n</div>'
    );

    // 4. SQL
    const sqlRes = formatCodeSnippet(
      "select id, username from users where plan_tier = 'select' order by created_at desc;",
      'sql'
    );
    assert.ok(sqlRes.formatted.includes('SELECT id, username'));
    assert.ok(sqlRes.formatted.includes("WHERE plan_tier = 'select'"), 'Preserves lowercase inside string literals');
    assert.ok(sqlRes.formatted.includes('ORDER BY created_at DESC;'));

    // 5. Python (dedent + tab to 4 spaces + comment spacing without breaking block indentation)
    const pyRes = formatCodeSnippet(
      '    def greet(name):\n    \t#say hello\n        return f"Hi {name}"',
      'python'
    );
    assert.equal(
      pyRes.formatted,
      'def greet(name):\n    # say hello\n    return f"Hi {name}"'
    );
  });

  test('formatCodeSnippet handles "other" via heuristic detection, C-brace fallback, plain dedent, and custom label', () => {
    // Auto-detects JSON when language is "other"
    const otherJson = formatCodeSnippet('{"token":"#8B75C9"}', 'other');
    assert.equal(otherJson.detectedLanguage, 'json');
    assert.equal(otherJson.resolvedBadgeLabel, 'json');
    assert.equal(otherJson.formatted, '{\n  "token": "#8B75C9"\n}');

    // Formats GLSL/Rust C-brace code when language is "other" with custom label
    const shaderRes = formatCodeSnippet(
      'void main(){vec3 c = vec3(0.5, 0.2, 0.8);gl_FragColor = vec4(c, 1.0);}',
      'other',
      'GLSL'
    );
    assert.equal(shaderRes.detectedLanguage, 'c-brace');
    assert.equal(shaderRes.resolvedBadgeLabel, 'GLSL');
    assert.equal(
      shaderRes.formatted,
      'void main() {\n  vec3 c = vec3(0.5, 0.2, 0.8);\n  gl_FragColor = vec4(c, 1.0);\n}'
    );

    // Non-destructive dedent for YAML/Bash when language is "other"
    const yamlRes = formatCodeSnippet('      theme:\n        accent: "#8B75C9"\n        mode: dark\n\n\n\n', 'other', 'YAML');
    assert.equal(yamlRes.detectedLanguage, 'plain');
    assert.equal(yamlRes.resolvedBadgeLabel, 'YAML');
    assert.equal(yamlRes.formatted, 'theme:\n  accent: "#8B75C9"\n  mode: dark');
    assert.equal(dedentAndNormalizeWhitespace('  a\n    b'), 'a\n  b');
  });

  test('tokenizeCodeForHighlight extracts comments, strings, keywords, properties, and normalized #HEX color tokens', () => {
    const lines = tokenizeCodeForHighlight(':root {\n  /* Brand */\n  --accent: #8b75c9;\n}');
    assert.equal(lines.length, 4);
    const commentLine = lines[1];
    assert.ok(commentLine.some((t) => t.type === 'comment' && t.text.includes('Brand')));
    const propLine = lines[2];
    assert.ok(propLine.some((t) => t.type === 'property' && t.text === '--accent'));
    const hexTok = propLine.find((t) => t.type === 'hex');
    assert.ok(hexTok, 'Expected hex token on line 3');
    assert.equal(hexTok?.hexValue, '#8B75C9');
  });
}
