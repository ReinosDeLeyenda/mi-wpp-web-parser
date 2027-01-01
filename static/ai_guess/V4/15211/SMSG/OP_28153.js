window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_28153", {
  opcode: "OP_28153",
  guessedName: "SMSG_ATTACK_START",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["AttackerGUID", fg_9.formatted]); off = fg_9.offset;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["VictimGUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "SMSG_ATTACK_START [28153 / 0x6DF9] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
