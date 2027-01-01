window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1991", {
  opcode: "OP_1991",
  guessedName: "CMSG_GUILD_DELETE_RANK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["RankOrder", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GUILD_DELETE_RANK [1991 / 0x07C7] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
