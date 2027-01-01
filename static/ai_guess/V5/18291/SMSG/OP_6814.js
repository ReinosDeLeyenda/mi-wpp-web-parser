window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_6814", {
  opcode: "OP_6814",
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
      title: "SMSG_ATTACK_START [6814 / 0x1A9E] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
