# Claude Memory Bank

## Project
微信小程序 - 公寓住客入住表 (Hotel Guest Registration Mini-Program)

## Tech Stack
- WeChat Mini-Program (原生框架)
- JavaScript (ES5 compatible - no `let`/`const`/`for...of`/`padStart`/arrow functions)
- CSS (rpx units)
- Git Bash on Windows + PowerShell for file operations

## Key Files
- `miniprogram/pages/index/index.js` - Main page logic
- `miniprogram/pages/index/index.wxml` - Template
- `miniprogram/pages/index/index.wxss` - Styles

## Critical Rules (DO NOT VIOLATE)

### 1. WeChat JS Engine Limitations
WeChat's JS engine on Windows may not support:
- `Array.prototype.map` - use `for` loops instead
- `for...of` - use basic `for` loop
- `let`/`const` - use `var`
- `padStart` - use manual padding
- `Array.isArray` - test with `Array.isArray || function(){...}`
- Arrow functions `=>` - use `function(){}` with `self = this`
- Template literals `` ` `` - use string concatenation with `+`

### 2. File Encoding
- Windows Git Bash outputs Chinese in GBK, which corrupts JS files
- PowerShell `WriteAllText` adds UTF-8 BOM which breaks JS parsing
- **Safe approach**: Use `python3 -c` with `\x22` for double quotes, or PowerShell with explicit UTF8 without BOM
- Always verify no BOM (`\xef\xbb\xbf`) in JS files

### 3. setData Size Limit
- WeChat `setData` has a ~1MB serialization limit
- 137 rooms × 32 date columns = 4384 cells, which exceeds the limit
- Keep display data small: generate table data incrementally
- Never call `refreshTable()` with large datasets

### 4. Known Bugs & Fixes
- **Table not showing**: Caused by `setData` size overflow from too many cells
  - Fix: generate minimal data directly, don't call `refreshTable()`
- **Button not responding**: Often caused by JS syntax errors or BOM in file
  - Fix: remove BOM, check balanced braces/parens
- **Chinese characters corrupted**: Caused by writing JS via bash `-c` argument
  - Fix: use Python `chr(34)` for quotes, use `python3 << 'EOF'` heredoc

## Current State
- Table display is NOT working due to setData overflow
- Modal now works (can add rooms)
- Adding rooms generates minimal table data (no guest detection, no remaining count)
- Working on fixing the table rendering
