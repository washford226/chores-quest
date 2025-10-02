# PowerShell script to fix test file
$content = Get-Content "c:\Work\chores-quest\__tests__\choreUtils.test.ts" -Raw

# Replace auto-weight with smart
$content = $content -replace "'auto-weight'", "'smart'"

# Replace multiple-all with all  
$content = $content -replace "'multiple-all'", "'all'"

# Replace empty arrays with member array, but be careful not to replace ones that should be empty
$content = $content -replace "(?<=assignmentType: string,\s+)\[\](?=,\s+\w+)", "['member-1']"
$content = $content -replace "(?<='smart',\s+)\[\](?=,\s+)", "['member-1']"
$content = $content -replace "(?<='single',\s+)\[\](?=,\s+)", "['member-1']"

# Write back to file
$content | Set-Content "c:\Work\chores-quest\__tests__\choreUtils.test.ts.new"