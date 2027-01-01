window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1598", {
  opcode: "OP_1598",
  guessedName: "CMSG_BF_MGR_QUEUE_EXIT_REQUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Battle Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_BF_MGR_QUEUE_EXIT_REQUEST [1598 / 0x063E] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
