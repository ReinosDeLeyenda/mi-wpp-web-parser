window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_65544", {
  opcode: "OP_65544",
  guessedName: "SMSG_SUSPEND_COMMS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Serial", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_SUSPEND_COMMS [65544 / 0x10008] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
