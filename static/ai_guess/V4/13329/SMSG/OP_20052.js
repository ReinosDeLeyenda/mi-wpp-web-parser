window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_20052", {
  opcode: "OP_20052",
  guessedName: "SMSG_TALENTS_INVOLUNTARILY_RESET",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_TALENTS_INVOLUNTARILY_RESET [20052 / 0x4E54] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
