window.WPP_AI_GUESS.register("V5", "17359", "SMSG", "OP_2146", {
  opcode: "OP_2146",
  guessedName: "SMSG_SUSPEND_COMMS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Serial", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_SUSPEND_COMMS [2146 / 0x0862] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
