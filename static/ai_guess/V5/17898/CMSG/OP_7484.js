window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_7484", {
  opcode: "OP_7484",
  guessedName: "CMSG_GUILD_DELETE_RANK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["RankOrder", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GUILD_DELETE_RANK [7484 / 0x1D3C] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
