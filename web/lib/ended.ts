/**
 * A quotation shown on its own, with a period if its last words have no mark. The records quoted on this site often print
 * none, and the quotation itself is kept as printed: the checks compare it with the record word for word.
 */
export const ended = (text: string) => (/[.?!…][”’"')\]]*$/.test(text) ? text : `${text.replace(/[,;:]$/, '')}.`)
