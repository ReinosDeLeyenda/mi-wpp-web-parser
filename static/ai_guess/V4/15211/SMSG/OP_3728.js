window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3728", {
  opcode: "OP_3728",
  guessedName: "SMSG_GUILD_CHALLENGE_COMPLETED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["ChallengeType", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["GoldAwarded", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["CurrentCount", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["XpAwarded", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["MaxCount", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_GUILD_CHALLENGE_COMPLETED [3728 / 0x0E90] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
