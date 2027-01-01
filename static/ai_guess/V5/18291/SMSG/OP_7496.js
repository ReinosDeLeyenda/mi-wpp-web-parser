window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_7496", {
  opcode: "OP_7496",
  guessedName: "SMSG_SUSPEND_COMMS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Serial", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_SUSPEND_COMMS [7496 / 0x1D48] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
