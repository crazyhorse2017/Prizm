/*
 * Highlighting for IDE languages Monaco 0.52 doesn't ship (see data/ideLanguages.ts). Each is a
 * small Monarch tokenizer built from one spec: keywords, types, comment markers and string quotes.
 * It colors code; it doesn't check it.
 */

type Spec = {
  keywords: string[];
  types?: string[];
  line?: string; // line comment marker
  block?: [string, string]; // block comment markers
  quotes?: string[];
  ignoreCase?: boolean;
  ident?: RegExp;
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SPECS: Record<string, Spec> = {
  wat: {
    keywords: 'module func param result local global export import memory table data elem type start call call_indirect block loop if then else end br br_if br_table return drop select unreachable nop mut offset'.split(' '),
    types: 'i32 i64 f32 f64 v128 funcref externref anyfunc'.split(' '),
    line: ';;',
    block: ['(;', ';)'],
    quotes: ['"'],
    ident: /\$?[a-zA-Z_][\w.$]*/,
  },
  zig: {
    keywords: 'const var fn pub return if else while for switch break continue defer errdefer try catch orelse struct enum union error test comptime inline extern export align packed and or null undefined unreachable async await suspend resume usingnamespace threadlocal'.split(' '),
    types: 'void bool u8 u16 u32 u64 usize i8 i16 i32 i64 isize f16 f32 f64 type anytype anyerror noreturn'.split(' '),
    line: '//',
    quotes: ['"', "'"],
    ident: /@?[a-zA-Z_]\w*/,
  },
  asm: {
    keywords: 'mov lea add sub mul imul div idiv inc dec and or xor not neg shl shr sal sar cmp test jmp je jne jz jnz jg jge jl jle ja jb call ret push pop syscall int nop section global extern db dw dd dq resb resw resd resq equ times ldr str b bl bx cbz cbnz'.split(' '),
    types: 'rax rbx rcx rdx rsi rdi rbp rsp r8 r9 r10 r11 r12 r13 r14 r15 eax ebx ecx edx esi edi ebp esp ax bx cx dx al bl cl dl x0 x1 x2 x3 x8 sp lr pc'.split(' '),
    line: ';',
    quotes: ['"', "'"],
    ignoreCase: true,
    ident: /[.a-zA-Z_][\w.]*/,
  },
  matlab: {
    keywords: 'function end if elseif else for while do until switch case otherwise try catch break continue return global persistent classdef properties methods events'.split(' '),
    types: 'disp zeros ones eye size length numel plot figure hold sum mean max min'.split(' '),
    line: '%',
    block: ['%{', '%}'],
    quotes: ["'", '"'],
  },
  sas: {
    keywords: 'data set run proc quit input datalines cards infile file put output if then else do end by where keep drop rename length format informat label retain merge select when otherwise array libname filename options title footnote'.split(' '),
    types: 'print sort means freq sql reg glm univariate contents export import'.split(' '),
    block: ['/*', '*/'],
    quotes: ['"', "'"],
    ignoreCase: true,
  },
  haskell: {
    keywords: 'module import qualified as hiding where let in if then else case of do data type newtype class instance deriving forall infix infixl infixr'.split(' '),
    types: 'Int Integer Float Double Char String Bool Maybe Either IO True False Just Nothing Left Right'.split(' '),
    line: '--',
    block: ['{-', '-}'],
    quotes: ['"'],
    ident: /[a-zA-Z_][\w']*/,
  },
  erlang: {
    keywords: 'module export import define record include after and andalso band begin bnot bor bsl bsr bxor case catch cond div end fun if let not of or orelse receive rem try when xor'.split(' '),
    types: 'atom integer float list tuple binary pid true false ok error undefined'.split(' '),
    line: '%',
    quotes: ['"'],
  },
  ocaml: {
    keywords: 'let in rec and fun function match with if then else begin end type of module struct sig open include val mutable try raise exception when as assert lazy object method new class inherit'.split(' '),
    types: 'int float string bool char unit list array option ref true false Some None'.split(' '),
    block: ['(*', '*)'],
    quotes: ['"'],
    ident: /[a-zA-Z_][\w']*/,
  },
  groovy: {
    keywords: 'def class interface trait enum extends implements import package return if else for while do switch case default break continue try catch finally throw throws new in as instanceof static final public private protected abstract'.split(' '),
    types: 'void int long double float boolean char byte short String Object List Map true false null this super'.split(' '),
    line: '//',
    block: ['/*', '*/'],
    quotes: ['"', "'"],
  },
  gdscript: {
    keywords: 'extends class_name func var const signal enum class static if elif else for while match break continue pass return await yield in is as and or not preload load onready export tool self super'.split(' '),
    types: 'void int float bool String Vector2 Vector3 Color Node Node2D Array Dictionary true false null'.split(' '),
    line: '#',
    quotes: ['"', "'"],
  },
  glsl: {
    keywords: 'if else for while do break continue return discard struct uniform in out inout const attribute varying layout precision highp mediump lowp flat smooth invariant'.split(' '),
    types: 'void bool int uint float double vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D samplerCube true false'.split(' '),
    line: '//',
    block: ['/*', '*/'],
    quotes: ['"'],
  },
  hlsl: {
    keywords: 'if else for while do break continue return discard struct cbuffer tbuffer register in out inout uniform static const typedef'.split(' '),
    types: 'void bool int uint half float double float2 float3 float4 float4x4 float3x3 int2 int3 int4 Texture2D SamplerState true false'.split(' '),
    line: '//',
    block: ['/*', '*/'],
    quotes: ['"'],
  },
  cobol: {
    keywords: 'identification division program-id environment configuration data working-storage section procedure display accept move to add subtract multiply divide compute if else end-if perform until varying from by stop run pic picture value goback call using giving'.split(' '),
    types: 'zero zeros space spaces high-value low-value'.split(' '),
    line: '*>',
    quotes: ['"', "'"],
    ignoreCase: true,
    ident: /[a-zA-Z][\w-]*/,
  },
};

function monarchFor(spec: Spec) {
  const comment: any[] = [];
  const root: any[] = [[/\s+/, 'white']];
  if (spec.block) {
    root.push([new RegExp(esc(spec.block[0])), 'comment', '@comment']);
    comment.push([new RegExp(esc(spec.block[1])), 'comment', '@pop'], [/./, 'comment']);
  }
  if (spec.line) root.push([new RegExp(`${esc(spec.line)}.*$`), 'comment']);
  for (const q of spec.quotes || []) {
    const e = esc(q);
    root.push([new RegExp(`${e}(?:[^${e}\\\\]|\\\\.)*${e}`), 'string']);
  }
  root.push(
    [/\b0[xX][0-9a-fA-F_]+\b/, 'number.hex'],
    [/\b\d[\d_]*(\.\d+)?([eE][+-]?\d+)?\b/, 'number'],
    [spec.ident || /[a-zA-Z_][\w-]*/, { cases: { '@keywords': 'keyword', '@types': 'type', '@default': 'identifier' } }],
    [/[{}()[\]]/, '@brackets'],
    [/[;,.:]/, 'delimiter'],
    [/[=<>!~?&|+\-*/^%@]+/, 'operator']
  );
  const tokenizer: Record<string, any[]> = { root };
  if (comment.length) tokenizer.comment = comment;
  return {
    ignoreCase: Boolean(spec.ignoreCase),
    keywords: spec.keywords,
    types: spec.types || [],
    tokenizer,
  };
}

/** Registers every extra language Monaco doesn't already know. Safe to call more than once. */
export function registerExtraLanguages(monaco: any) {
  const known = new Set((monaco.languages.getLanguages?.() || []).map((l: any) => l.id));
  for (const [id, spec] of Object.entries(SPECS)) {
    if (known.has(id)) continue;
    monaco.languages.register({ id });
    monaco.languages.setMonarchTokensProvider(id, monarchFor(spec));
    monaco.languages.setLanguageConfiguration(id, {
      comments: { lineComment: spec.line, blockComment: spec.block },
      brackets: [
        ['{', '}'],
        ['[', ']'],
        ['(', ')'],
      ],
      autoClosingPairs: [
        { open: '{', close: '}' },
        { open: '[', close: ']' },
        { open: '(', close: ')' },
        ...(spec.quotes || []).map((q) => ({ open: q, close: q })),
      ],
    });
  }
}

export const EXTRA_LANGUAGE_IDS: ReadonlyArray<string> = Object.keys(SPECS);
