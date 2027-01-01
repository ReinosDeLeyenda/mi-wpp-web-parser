window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3777", {
  opcode: "OP_3777",
  guessedName: "SMSG_PET_MODE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Guid", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_PET_MODE [3777 / 0x0EC1] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
