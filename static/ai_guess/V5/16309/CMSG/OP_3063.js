window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_3063", {
  opcode: "OP_3063",
  guessedName: "CMSG_UNLEARN_SPECIALIZATION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["SpecIndex", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_UNLEARN_SPECIALIZATION [3063 / 0x0BF7] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
