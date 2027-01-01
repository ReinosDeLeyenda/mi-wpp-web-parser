window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_11810", {
  opcode: "OP_11810",
  guessedName: "CMSG_SET_FACTION_AT_WAR",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 2 > bytes.length) return null;
    fields.push(["FactionIndex", ${readU16(bytes, off)}]); off += 2;
    return {
      title: "CMSG_SET_FACTION_AT_WAR [11810 / 0x2E22] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
