declare module 'mock-fs' {
  interface FileConfig {
    /** File contents as string or Buffer */
    content?: string | Buffer;
    /** File modification time */
    mtime?: Date;
    /** File birthtime */
    birthtime?: Date;
    /** Read mode */
    mode?: number;
  }

  type DirectoryConfig = {
    [name: string]: string | Buffer | FileConfig | DirectoryConfig | number;
  };

  interface Options {
    /** Whether to create a mock `tmp` dir automatically */
    createCwd?: boolean;
    /** Whether to create a mock `tmp` dir automatically */
    createTmp?: boolean;
  }

  /**
   * Replace the filesystem with a mock.
   * @param config Directory tree to mock
   * @param options Additional options
   */
  function mock(config?: DirectoryConfig, options?: Options): void;

  /**
   * Restore the real filesystem.
   */
  namespace mock {
    function restore(): void;
    function fs(): typeof import('fs');
    function directory(config?: DirectoryConfig): DirectoryConfig;
    function file(config: FileConfig): FileConfig;
  }

  export = mock;
}
