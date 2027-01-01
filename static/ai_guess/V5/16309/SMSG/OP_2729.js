window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_2729", {
  opcode: "OP_2729",
  guessedName: "SMSG_TALENTS_INVOLUNTARILY_RESET",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_TALENTS_INVOLUNTARILY_RESET [2729 / 0x0AA9] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
