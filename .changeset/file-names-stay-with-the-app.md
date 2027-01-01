---
"@kozmos-ds/react": minor
---

**FileUpload's events no longer carry a file's name.** `files_selected` sends how many files were
chosen, in `count`, and `file_removed` sends nothing with it. Both sent the names, in `names` and
`name`, and a file's name can be personal ("Passport, A. Person.pdf"). The events themselves, and
what `onFileSelect` and `onFilesChange` give your app, are as they were. An app that counted on the
names takes them from its own callback.
