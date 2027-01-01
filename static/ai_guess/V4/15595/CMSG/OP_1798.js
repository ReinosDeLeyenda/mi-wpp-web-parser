window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_1798", {
  opcode: "OP_1798",
  guessedName: "CMSG_SET_FACTION_AT_WAR",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 2 > bytes.length) return null;
    fields.push(["FactionIndex", ${readU16(bytes, off)}]); off += 2;
    return {
      title: "CMSG_SET_FACTION_AT_WAR [1798 / 0x0706] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
