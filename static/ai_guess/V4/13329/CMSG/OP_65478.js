window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_65478", {
  opcode: "OP_65478",
  guessedName: "CMSG_GUILD_DELETE_RANK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["RankOrder", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GUILD_DELETE_RANK [65478 / 0xFFC6] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
