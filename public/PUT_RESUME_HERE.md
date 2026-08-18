# Resume slot

Two links on the site point at `/Vasanth_Anbukumar_Resume.pdf`: the file icon in
the identity rail and the `resume.pdf` chip in the Contact section. Until a file
lands here, both 404.

Drop a **tailored** application resume at:

    public/Vasanth_Anbukumar_Resume.pdf

Not the master source-of-truth file. That one carries the verification appendix,
internal product names, and compensation, none of which belong on a public URL.

To point at a different filename, change the two `href` values in
`src/content/profile.ts` (`socials` and `channels`). To drop the link entirely,
remove those two entries.

Delete this file once the PDF is in place.
