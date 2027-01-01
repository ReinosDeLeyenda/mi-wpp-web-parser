window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_12852", {
  opcode: "OP_12852",
  guessedName: "CMSG_GUILD_DELETE_RANK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["RankOrder", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GUILD_DELETE_RANK [12852 / 0x3234] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
