window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_3657", {
  opcode: "OP_3657",
  guessedName: "CMSG_SET_WATCHED_FACTION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["FactionIndex", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SET_WATCHED_FACTION [3657 / 0x0E49] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
