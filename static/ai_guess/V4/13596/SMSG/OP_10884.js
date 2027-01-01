window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_10884", {
  opcode: "OP_10884",
  guessedName: "SMSG_TALENTS_INVOLUNTARILY_RESET",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_TALENTS_INVOLUNTARILY_RESET [10884 / 0x2A84] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
