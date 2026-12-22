export const limits = {
  conport: 40000,
  'superpowers-conport': 30000,
  'conport-routine': 24333,
  'conport-roadmap': 14201,
}

// Scan delimiters in the original buffer. Decoding or splitting/rejoining lines
// would make the byte boundary depend on encoding or newline conversion.
export function skillBody(file) {
  let start = 0
  while (start < file.length) {
    const lf = file.indexOf(10, start)
    if (lf < 0) break
    const end = file[lf - 1] === 13 ? lf - 1 : lf
    const delimiter = file.subarray(start, end).equals(Buffer.from('---'))
    if (start === 0 && !delimiter) break
    if (start > 0 && delimiter) return file.subarray(lf + 1)
    start = lf + 1
  }
  throw new Error('Missing or unclosed skill frontmatter')
}

export function checkBody(skill, file) {
  const size = skillBody(file).length
  const limit = limits[skill]
  if (!Number.isInteger(limit)) throw new Error('Missing budget for ' + skill)
  if (size > limit) {
    throw new Error('skills/' + skill + '/SKILL.md body ' + size + ' > ' + limit +
      ' bytes. Move a situational section to references/.')
  }
}
