window.WPP_AI_GUESS.register("V5", "17898", "SMSG", "OP_1547", {
  opcode: "OP_1547",
  guessedName: "SMSG_SHOW_BANK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_SHOW_BANK [1547 / 0x060B] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
