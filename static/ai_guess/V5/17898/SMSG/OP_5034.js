window.WPP_AI_GUESS.register("V5", "17898", "SMSG", "OP_5034", {
  opcode: "OP_5034",
  guessedName: "SMSG_BATTLE_PET_TRAP_LEVEL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 2 > bytes.length) return null;
    fields.push(["Int10", ${dv.getInt16(off, true)}]); off += 2;
    return {
      title: "SMSG_BATTLE_PET_TRAP_LEVEL [5034 / 0x13AA] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
