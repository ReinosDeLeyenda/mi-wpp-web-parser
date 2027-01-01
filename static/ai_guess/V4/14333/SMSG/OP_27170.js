window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_27170", {
  opcode: "OP_27170",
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
      title: "SMSG_ATTACK_START [27170 / 0x6A22] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
