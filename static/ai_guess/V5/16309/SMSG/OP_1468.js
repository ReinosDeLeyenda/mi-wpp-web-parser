window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1468", {
  opcode: "OP_1468",
  guessedName: "SMSG_PET_SPECIALIZATION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 2 > bytes.length) return null;
    fields.push(["Specialization", ${dv.getInt16(off, true)}]); off += 2;
    return {
      title: "SMSG_PET_SPECIALIZATION [1468 / 0x05BC] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
