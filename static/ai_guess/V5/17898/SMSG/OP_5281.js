window.WPP_AI_GUESS.register("V5", "17898", "SMSG", "OP_5281", {
  opcode: "OP_5281",
  guessedName: "SMSG_BATTLEPET_CAGE_DATA_ERROR",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Int10", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_BATTLEPET_CAGE_DATA_ERROR [5281 / 0x14A1] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
