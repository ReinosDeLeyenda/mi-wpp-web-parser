window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_2717", {
  opcode: "OP_2717",
  guessedName: "SMSG_BATTLE_PET_TRAP_LEVEL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 2 > bytes.length) return null;
    fields.push(["Int10", ${dv.getInt16(off, true)}]); off += 2;
    return {
      title: "SMSG_BATTLE_PET_TRAP_LEVEL [2717 / 0x0A9D] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
