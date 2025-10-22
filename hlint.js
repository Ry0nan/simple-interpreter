// Import required Node.js modules
const fs = require('fs');
const path = require('path');

// --- Configuration ---
const KEYWORD_PATTERN = /\b(integer|double|if|output)\b/gi;
const SYMBOL_PATTERN = /(:=|:|>|<|==|!=|\+|-|;|\(|\)|"|<<)/g;
const symbolTable = new Map();

/**
 * Task 1: Removes all whitespace and writes to NOSPACES.TXT
 * @param {string} content - The full source code as a string.
 */
function createNoSpacesFile(content) {
    const noSpacesContent = content.replace(/\s+/g, '');
    try {
        fs.writeFileSync('NOSPACES.TXT', noSpacesContent);
    } catch (e) {
        console.error(`ERROR: Could not write to NOSPACES.TXT: ${e.message}`);
        throw e; 
    }
}

/**
 * Task 2: Finds all keywords and symbols and writes them to RES_SYM.TXT
 * @param {string} content - The full source code as a string.
 */
function createReservedSymbolsFile(content) {
    const foundItems = new Set();
    let keywordMatch;
    while ((keywordMatch = KEYWORD_PATTERN.exec(content)) !== null) {
        foundItems.add(keywordMatch[0].toLowerCase());
    }

    let symbolMatch;
    while ((symbolMatch = SYMBOL_PATTERN.exec(content)) !== null) {
        foundItems.add(symbolMatch[0]);
    }

    try {
        const fileContent = Array.from(foundItems).join('\n');
        fs.writeFileSync('RES_SYM.TXT', fileContent);
    } catch (e) {
        console.error(`ERROR: Could not write to RES_SYM.TXT: ${e.message}`);
        throw e;
    }
}

// check if a string is a number
function isNumeric(str) {
    if (typeof str != "string") return false;
    return !isNaN(str) && !isNaN(parseFloat(str));
}

/**
 * Task 3: Performs syntax analysis on the source code.
 * @param {string} content - The full source code as a string.
 * @returns {boolean} true if syntax is valid, false otherwise.
 */
function checkSyntax(content) {
    const noSpacesContent = content.replace(/\s+/g, '');
    const statements = noSpacesContent.split(/(?<=;)/).filter(s => s.length > 0);

    // --- Regex Patterns for HL Language Rules ---
    const declPattern = /^(\w+):(integer|double);$/i;
    const assignPattern = /^(\w+):=((\"[^\"]*\")|([\w\d\.\+-]+));$/i;
    const outputPattern = /^output<<(.*?);$/i;
    const ifPattern = /^if\(([\w\d\.\+-<>!=]+)\)(.+?);$/i;

    // --- Begin Parsing ---
    try {
        for (const stmt of statements) {
            const declMatch = stmt.match(declPattern);
            const assignMatch = stmt.match(assignPattern);
            const outputMatch = stmt.match(outputPattern);
            const ifMatch = stmt.match(ifPattern);

            if (declMatch) {
                const varName = declMatch[1].toLowerCase();
                const varType = declMatch[2].toLowerCase();
                symbolTable.set(varName, varType);
                
            } else if (assignMatch) {
                const varName = assignMatch[1].toLowerCase();
                if (!symbolTable.has(varName)) {
                    console.error(`Syntax Error: Variable '${varName}' not declared.`);
                    return false;
                }
                
            } else if (outputMatch) {
                const value = outputMatch[1];
                if (!value.startsWith('"') && !isNumeric(value)) {
                    if (!symbolTable.has(value.toLowerCase())) {
                        console.error(`Syntax Error: Variable '${value}' not declared.`);
                        return false; 
                    }
                }
                
            } else if (ifMatch) {
                const innerStmt = ifMatch[2];
                const innerOutputPattern = /^output<<.*/i;
                const innerAssignPattern = /^\w+:=.*/i;

                if (!innerOutputPattern.test(innerStmt) && !innerAssignPattern.test(innerStmt)) {
                    console.error(`Syntax Error: Invalid statement inside if: ${innerStmt}`);
                    return false;
                }

            } else {
                console.error(`Syntax Error: Unrecognized statement: ${stmt}`);
                return false;
            }
        }
    } catch (e) {
        console.error(`Internal Parser Error: ${e.message}`);
        return false;
    }

    return true; // NO ERROR(S) FOUND
}

// run the interpreter
function main() {
    if (process.argv.length < 3) {
        console.log("ERROR: Please provide the source file name.");
        console.log("Usage: node hlint.js <filename.hl>");
        return;
    }

    const filename = process.argv[2];
    let fileContent;
    try {
        fileContent = fs.readFileSync(filename, 'utf8');
    } catch (e) {
        console.error(`ERROR: Could not read file '${filename}'. ${e.message}`);
        return;
    }

    try {
        createNoSpacesFile(fileContent);
        createReservedSymbolsFile(fileContent);
        const syntaxOk = checkSyntax(fileContent);

        if (syntaxOk) {
            console.log("NO ERROR(S) FOUND");
        } else {
            console.log("ERROR");
        }

    } catch (e) {
    }
}

main();

