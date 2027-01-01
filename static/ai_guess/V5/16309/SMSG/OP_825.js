window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_825", {
  opcode: "OP_825",
  guessedName: "SMSG_BATTLE_PET_TRAP_LEVEL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 2 > bytes.length) return null;
    fields.push(["Int10", ${dv.getInt16(off, true)}]); off += 2;
    return {
      title: "SMSG_BATTLE_PET_TRAP_LEVEL [825 / 0x0339] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
