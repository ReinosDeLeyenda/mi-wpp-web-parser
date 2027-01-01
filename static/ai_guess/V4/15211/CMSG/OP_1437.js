window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_1437", {
  opcode: "OP_1437",
  guessedName: "CMSG_SET_WATCHED_FACTION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["FactionIndex", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SET_WATCHED_FACTION [1437 / 0x059D] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
