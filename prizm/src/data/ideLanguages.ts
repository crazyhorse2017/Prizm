/*
 * Languages for the Developer Portal IDE's "Any language" mode. Each has its own file name (that is
 * what a draft stores, and the Worker allows only these names), the Monaco language that highlights
 * it, and a starter program. Monaco 0.52 ships most of these; the ones it lacks get a small tokenizer
 * in pages/developer-portal/monacoExtraLanguages.ts (marked `extra`).
 * Shared by the client and the Worker, so it imports nothing.
 */

export type IdeLanguage = {
  id: string;
  label: string;
  group: string;
  file: string;
  monaco: string;
  starter: string;
};

const L = (id: string, label: string, group: string, file: string, monaco: string, starter: string): IdeLanguage => ({
  id,
  label,
  group,
  file,
  monaco,
  starter: `${starter}\n`,
});

export const IDE_LANGUAGES: ReadonlyArray<IdeLanguage> = [
  // Web
  L('javascript', 'JavaScript', 'Web', 'main.js', 'javascript', "const name = 'Prizm';\nconsole.log(`Hello, ${name}!`);"),
  L('typescript', 'TypeScript', 'Web', 'main.ts', 'typescript', "const greet = (name: string): string => `Hello, ${name}!`;\nconsole.log(greet('Prizm'));"),
  L('html', 'HTML', 'Web', 'page.html', 'html', '<!doctype html>\n<html lang="en">\n  <head><title>Hello</title></head>\n  <body><h1>Hello, Prizm!</h1></body>\n</html>'),
  L('css', 'CSS', 'Web', 'styles.css', 'css', ':root {\n  --accent: #8b75c9;\n}\n\nh1 {\n  color: var(--accent);\n}'),
  L('php', 'PHP', 'Web', 'index.php', 'php', "<?php\n$name = 'Prizm';\necho \"Hello, $name!\";"),
  L('wasm', 'WebAssembly (text)', 'Web', 'module.wat', 'wat', '(module\n  (func $add (param $a i32) (param $b i32) (result i32)\n    local.get $a\n    local.get $b\n    i32.add)\n  (export "add" (func $add)))'),
  L('dart', 'Dart', 'Web', 'main.dart', 'dart', "void main() {\n  final name = 'Prizm';\n  print('Hello, $name!');\n}"),
  // General purpose
  L('python', 'Python', 'General purpose', 'main.py', 'python', 'def greet(name: str) -> str:\n    return f"Hello, {name}!"\n\nprint(greet("Prizm"))'),
  L('java', 'Java', 'General purpose', 'Main.java', 'java', 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, Prizm!");\n  }\n}'),
  L('csharp', 'C#', 'General purpose', 'Program.cs', 'csharp', 'var name = "Prizm";\nConsole.WriteLine($"Hello, {name}!");'),
  L('go', 'Go', 'General purpose', 'main.go', 'go', 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Hello, Prizm!")\n}'),
  L('ruby', 'Ruby', 'General purpose', 'main.rb', 'ruby', 'name = "Prizm"\nputs "Hello, #{name}!"'),
  L('kotlin', 'Kotlin', 'General purpose', 'Main.kt', 'kotlin', 'fun main() {\n    val name = "Prizm"\n    println("Hello, $name!")\n}'),
  L('swift', 'Swift', 'General purpose', 'main.swift', 'swift', 'let name = "Prizm"\nprint("Hello, \\(name)!")'),
  // Systems
  L('rust', 'Rust', 'Systems', 'main.rs', 'rust', 'fn main() {\n    let name = "Prizm";\n    println!("Hello, {name}!");\n}'),
  L('cpp', 'C++', 'Systems', 'main.cpp', 'cpp', '#include <iostream>\n\nint main() {\n  std::cout << "Hello, Prizm!" << std::endl;\n  return 0;\n}'),
  L('c', 'C', 'Systems', 'main.c', 'c', '#include <stdio.h>\n\nint main(void) {\n  printf("Hello, Prizm!\\n");\n  return 0;\n}'),
  L('zig', 'Zig', 'Systems', 'main.zig', 'zig', 'const std = @import("std");\n\npub fn main() void {\n    std.debug.print("Hello, {s}!\\n", .{"Prizm"});\n}'),
  L('asm', 'Assembly (x86-64)', 'Systems', 'main.asm', 'asm', 'section .data\n    msg db "Hello, Prizm!", 10\n\nsection .text\n    global _start\n_start:\n    mov rax, 1        ; write\n    mov rdi, 1        ; stdout\n    mov rsi, msg\n    mov rdx, 14\n    syscall\n    mov rax, 60       ; exit\n    xor rdi, rdi\n    syscall'),
  L('objective-c', 'Objective-C', 'Systems', 'main.m', 'objective-c', '#import <Foundation/Foundation.h>\n\nint main(void) {\n  @autoreleasepool {\n    NSLog(@"Hello, Prizm!");\n  }\n  return 0;\n}'),
  // Data and queries
  L('sql', 'SQL', 'Data and queries', 'query.sql', 'sql', "SELECT name, hex\nFROM colors\nWHERE hex LIKE '#8B%'\nORDER BY name;"),
  L('pgsql', 'PostgreSQL (PL/pgSQL)', 'Data and queries', 'function.pgsql', 'pgsql', "CREATE FUNCTION greet(who text) RETURNS text AS $$\nBEGIN\n  RETURN 'Hello, ' || who || '!';\nEND;\n$$ LANGUAGE plpgsql;"),
  L('tsql', 'T-SQL', 'Data and queries', 'query.tsql', 'sql', "DECLARE @name NVARCHAR(20) = N'Prizm';\nSELECT TOP 10 * FROM dbo.Colors WHERE Name = @name;"),
  L('graphql', 'GraphQL', 'Data and queries', 'query.graphql', 'graphql', 'query Palette($id: ID!) {\n  palette(id: $id) {\n    name\n    colors { hex }\n  }\n}'),
  L('cypher', 'Cypher', 'Data and queries', 'query.cypher', 'cypher', "MATCH (p:Palette)-[:USES]->(c:Color {hex: '#8B75C9'})\nRETURN p.name\nLIMIT 10;"),
  L('mql', 'MongoDB Query Language', 'Data and queries', 'query.mongodb.js', 'javascript', "db.colors.find({ hex: { $regex: '^#8B' } }).sort({ name: 1 }).limit(10);"),
  // Data science
  L('r', 'R', 'Data science', 'analysis.R', 'r', 'colors <- c("#8B75C9", "#65BFA5")\nprint(paste("Hello,", "Prizm!"))'),
  L('julia', 'Julia', 'Data science', 'main.jl', 'julia', 'name = "Prizm"\nprintln("Hello, $name!")'),
  L('matlab', 'MATLAB', 'Data science', 'script.m', 'matlab', "% A palette as an RGB matrix\npalette = [139 117 201; 101 191 165] / 255;\ndisp('Hello, Prizm!')"),
  L('mojo', 'Mojo', 'Data science', 'main.mojo', 'python', 'fn main():\n    var name: String = "Prizm"\n    print("Hello,", name)'),
  L('sas', 'SAS', 'Data science', 'program.sas', 'sas', 'data colors;\n  input name $ hex $;\n  datalines;\nviolet #8B75C9\n;\nrun;\n\nproc print data=colors;\nrun;'),
  // Functional
  L('elixir', 'Elixir', 'Functional', 'main.exs', 'elixir', 'name = "Prizm"\nIO.puts("Hello, #{name}!")'),
  L('scala', 'Scala', 'Functional', 'Main.scala', 'scala', '@main def hello(): Unit =\n  val name = "Prizm"\n  println(s"Hello, $name!")'),
  L('clojure', 'Clojure', 'Functional', 'core.clj', 'clojure', '(defn greet [name]\n  (str "Hello, " name "!"))\n\n(println (greet "Prizm"))'),
  L('haskell', 'Haskell', 'Functional', 'Main.hs', 'haskell', 'greet :: String -> String\ngreet name = "Hello, " ++ name ++ "!"\n\nmain :: IO ()\nmain = putStrLn (greet "Prizm")'),
  L('erlang', 'Erlang', 'Functional', 'hello.erl', 'erlang', '-module(hello).\n-export([main/0]).\n\nmain() ->\n    io:format("Hello, ~s!~n", ["Prizm"]).'),
  L('fsharp', 'F#', 'Functional', 'Program.fs', 'fsharp', 'let greet name = sprintf "Hello, %s!" name\nprintfn "%s" (greet "Prizm")'),
  L('ocaml', 'OCaml', 'Functional', 'main.ml', 'ocaml', 'let greet name = "Hello, " ^ name ^ "!"\n\nlet () = print_endline (greet "Prizm")'),
  // Scripting and DevOps
  L('bash', 'Bash', 'Scripting and DevOps', 'script.sh', 'shell', '#!/usr/bin/env bash\nname="Prizm"\necho "Hello, ${name}!"'),
  L('powershell', 'PowerShell', 'Scripting and DevOps', 'script.ps1', 'powershell', '$name = "Prizm"\nWrite-Output "Hello, $name!"'),
  L('lua', 'Lua', 'Scripting and DevOps', 'main.lua', 'lua', 'local name = "Prizm"\nprint("Hello, " .. name .. "!")'),
  L('perl', 'Perl', 'Scripting and DevOps', 'main.pl', 'perl', 'use strict;\nuse warnings;\n\nmy $name = "Prizm";\nprint "Hello, $name!\\n";'),
  L('groovy', 'Groovy', 'Scripting and DevOps', 'build.groovy', 'groovy', 'def name = "Prizm"\nprintln "Hello, ${name}!"'),
  // Games, graphics and contracts
  L('gdscript', 'GDScript', 'Games, graphics and contracts', 'player.gd', 'gdscript', 'extends Node2D\n\nvar speed := 200.0\n\nfunc _ready() -> void:\n\tprint("Hello, Prizm!")'),
  L('glsl', 'GLSL', 'Games, graphics and contracts', 'shader.frag', 'glsl', '#version 300 es\nprecision mediump float;\n\nout vec4 fragColor;\n\nvoid main() {\n  fragColor = vec4(0.545, 0.459, 0.788, 1.0);\n}'),
  L('hlsl', 'HLSL', 'Games, graphics and contracts', 'shader.hlsl', 'hlsl', 'float4 main(float4 pos : SV_POSITION) : SV_TARGET\n{\n    return float4(0.545, 0.459, 0.788, 1.0);\n}'),
  L('solidity', 'Solidity', 'Games, graphics and contracts', 'Greeter.sol', 'sol', '// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract Greeter {\n    function greet() external pure returns (string memory) {\n        return "Hello, Prizm!";\n    }\n}'),
  // Infrastructure and config
  L('hcl', 'HCL (Terraform)', 'Infrastructure and config', 'main.tf', 'hcl', 'variable "name" {\n  default = "Prizm"\n}\n\noutput "greeting" {\n  value = "Hello, ${var.name}!"\n}'),
  L('yaml', 'YAML', 'Infrastructure and config', 'config.yaml', 'yaml', 'name: Prizm\ncolors:\n  - "#8B75C9"\n  - "#65BFA5"'),
  L('json', 'JSON', 'Infrastructure and config', 'data.json', 'json', '{\n  "name": "Prizm",\n  "colors": ["#8B75C9", "#65BFA5"]\n}'),
  L('vb', 'Visual Basic (.NET / VBA)', 'Infrastructure and config', 'Module1.vb', 'vb', 'Module Module1\n    Sub Main()\n        Console.WriteLine("Hello, Prizm!")\n    End Sub\nEnd Module'),
  L('cobol', 'COBOL', 'Infrastructure and config', 'hello.cbl', 'cobol', '       IDENTIFICATION DIVISION.\n       PROGRAM-ID. HELLO.\n       PROCEDURE DIVISION.\n           DISPLAY "Hello, Prizm!".\n           STOP RUN.'),
];

export const IDE_LANGUAGE_FILES: ReadonlySet<string> = new Set(IDE_LANGUAGES.map((l) => l.file));

export const DEFAULT_IDE_LANGUAGE = IDE_LANGUAGES[0];

/** The language a code-mode file belongs to (by its exact file name), if any. */
export function ideLanguageForFile(fileName: string): IdeLanguage | undefined {
  return IDE_LANGUAGES.find((l) => l.file === fileName);
}
