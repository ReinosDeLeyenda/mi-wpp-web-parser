window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_13768", {
  opcode: "OP_13768",
  guessedName: "CMSG_SET_WATCHED_FACTION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["FactionIndex", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SET_WATCHED_FACTION [13768 / 0x35C8] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
