window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_18966", {
  opcode: "OP_18966",
  guessedName: "CMSG_CALENDAR_GUILD_FILTER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Min Level", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Max Level", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Min Rank", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CALENDAR_GUILD_FILTER [18966 / 0x4A16] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
