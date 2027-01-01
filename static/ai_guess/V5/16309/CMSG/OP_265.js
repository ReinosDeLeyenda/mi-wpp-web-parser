window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_265", {
  opcode: "OP_265",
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
      title: "CMSG_CALENDAR_GUILD_FILTER [265 / 0x0109] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
